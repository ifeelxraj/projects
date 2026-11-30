from datetime import date, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from tools import projects_evening_batch as evening


class SizeTests(unittest.TestCase):
    def test_sizes_are_full_batches_within_the_backlog(self):
        choices = set()
        for i in range(366):
            day = (date(2030, 1, 1) + timedelta(days=i)).isoformat()
            for available in (0, 99, 100, 149, 151, 200, 250, 299, 300, 10000):
                n = evening.choose_size('sample/repo', day, available)
                self.assertLessEqual(n, available)
                if available < 100:
                    self.assertEqual(n, 0)
                else:
                    self.assertIn(n, (100, 150, 200, 250, 300))
                    choices.add(n)
            self.assertEqual(evening.choose_size('sample/repo', day, 301),
                             evening.choose_size('sample/repo', day, 301))
        self.assertEqual(choices, set(evening.SIZES))


class GitQueueTests(unittest.TestCase):
    def setUp(self):
        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.repo = Path(self.tmp.name)
        self.git('init', '-q', '-b', evening.BRANCH)
        self.git('config', 'user.name', 'Synthetic fixture')
        self.git('config', 'user.email', 'fixture@example.invalid')
        self.base = self.commit('Initial fixture', 'readme', 'base')
        for ref in (evening.BASE, evening.BRANCH):
            self.git('update-ref', 'refs/remotes/origin/' + ref, self.base)

    def git(self, *args):
        return evening.git(*args, cwd=self.repo)

    def commit(self, title, path, value):
        f = self.repo / path
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(value + '\n', encoding='utf-8')
        self.git('add', '--', path)
        self.git('commit', '-qm', title)
        return self.git('rev-parse', 'HEAD')

    def test_original_objects_preserved_and_tail_left_for_later(self):
        one = self.commit('feat: first fixture', 'work', 'one')
        two = self.commit('test: second fixture', 'work', 'two')
        self.assertEqual(evening.linear_batch(self.base, two, 1, self.repo), [one])
        bundle = self.repo / 'source.bundle'
        self.git('bundle', 'create', str(bundle), 'refs/heads/' + evening.BRANCH, '^' + self.base)
        self.assertEqual(evening.bundle_tip(bundle, self.repo), two)
        self.assertEqual(self.git('rev-parse', 'refs/remotes/origin/' + evening.BRANCH), self.base)

    def test_no_empty_or_workflow_changing_commits(self):
        one = self.commit('chore: change controls', '.github/workflows/example.yml', 'fixture')
        with self.assertRaisesRegex(evening.Blocked, 'controls'):
            evening.linear_batch(self.base, one, cwd=self.repo)
        self.git('commit', '--allow-empty', '-qm', 'docs: synthetic empty fixture')
        with self.assertRaisesRegex(evening.Blocked, 'empty'):
            evening.linear_batch(one, self.git('rev-parse', 'HEAD'), cwd=self.repo)

    def test_reserved_day_and_empty_outbox_do_not_download_or_write(self):
        with patch.object(evening, 'git', side_effect=self.git_without_module_mock):
            for items, expected in [(None, 'holding'), ({'batch-2030-01-01.json'}, 'already reserved; no second push')]:
                with self.subTest(expected=expected), patch.object(evening, 'inventory', return_value=items):
                    result = evening.plan('sample/repo', '2030-01-01', None)
                    self.assertEqual((result['state'], result['count']), (expected, 0))

    def git_without_module_mock(self, *args, **kwargs):
        import subprocess
        return subprocess.check_output(['git', *args], cwd=self.repo, text=True).strip()

    def test_full_batch_from_release_bundle_moves_only_the_selected_original_commits(self):
        """Use a local bare remote and real Git objects; no GitHub writes or public commits."""
        import os
        import shutil
        import subprocess
        import time

        with TemporaryDirectory() as scratch:
            root = Path(scratch)
            remote, runner = root / 'fixture.git', root / 'runner'
            self.git('clone', '--quiet', '--bare', str(self.repo), str(remote))
            self.git('clone', '--quiet', '--no-local', str(remote), str(runner))
            evening.git('update-ref', 'refs/remotes/origin/main', self.base, cwd=runner)

            stream = []
            for i in range(115):
                title, content = f'test: synthetic case {i}', str(i)
                stream.extend([f'commit refs/heads/{evening.BRANCH}', f'mark :{i + 1}',
                               f'committer Fixture <fixture@example.invalid> {int(time.time())} +0000',
                               f'data {len(title)}', title, f'from {self.base if i == 0 else ":" + str(i)}',
                               'M 100644 inline work.txt', f'data {len(content)}', content, ''])
            subprocess.run(['git', 'fast-import', '--quiet'], cwd=self.repo, check=True,
                           input=('\n'.join(stream) + '\ndone\n').encode())
            tip = self.git('rev-parse', evening.BRANCH)
            name = f'ready-{tip}.bundle'
            self.git('bundle', 'create', str(root / name), 'refs/heads/' + evening.BRANCH, '^' + self.base)
            original = self.git('rev-list', '--reverse', f'{self.base}..{tip}').splitlines()
            real_call = evening.call

            def local_api(*args, **kwargs):
                if args[:3] == ('gh', 'release', 'download'):
                    self.assertEqual(args[args.index('--pattern') + 1], name)
                    shutil.copyfile(root / name, Path(args[-1]) / name)
                    return ''
                return real_call(*args, **kwargs)

            before = Path.cwd()
            try:
                os.chdir(runner)
                with patch.object(evening, 'inventory', return_value={name}), patch.object(evening, 'call', local_api):
                    result = evening.plan('sample/repo', '2030-01-01', root / 'batch')
                    self.assertEqual((result['count'], result['head'], result['available']), (100, original[99], 115))
                    self.assertEqual(evening.git('rev-parse', 'HEAD'), self.base)
                    self.assertEqual(evening.git('branch', '--show-current'), evening.BRANCH)
                    evening.git('fetch', '--quiet', str(root / 'batch' / 'batch.bundle'), 'refs/evening/local-candidate')
                    self.assertEqual(evening.git('rev-parse', 'FETCH_HEAD'), original[99])
                    evening.git('update-ref', 'refs/heads/' + evening.BRANCH, original[99], self.base)
                    evening.git('push', '--quiet', 'origin', evening.BRANCH)
                    self.assertEqual(evening.remote_tip(), original[99])
                    evening.git('update-ref', 'refs/remotes/origin/main', original[99])
                    later = evening.plan('sample/repo', '2030-01-02', None)
                    self.assertEqual((later['count'], later['available']), (0, 15))
            finally:
                os.chdir(before)

    def test_stage_uploads_original_tip_once_without_pushing_or_clobbering(self):
        import os
        import subprocess

        tip = self.commit('fix: preserve the fixture', 'work.txt', 'checked')
        uploads = set()
        commands = []
        real_call = evening.call

        def local_api(*args, **kwargs):
            if args[0] != 'gh':
                return real_call(*args, **kwargs)
            commands.append(args)
            if args[:3] == ('gh', 'release', 'upload'):
                bundle = Path(args[4])
                self.assertEqual(evening.bundle_tip(bundle), tip)
                self.assertNotIn('--clobber', args)
                uploads.add(bundle.name)
            return ''

        before = Path.cwd()
        try:
            os.chdir(self.repo)
            with patch.object(evening, 'remote_tip', return_value=self.base), \
                 patch.object(evening, 'inventory', side_effect=lambda _: uploads or None), \
                 patch.object(evening, 'call', local_api):
                # Provide the offline verify command in this disposable fixture only.
                (self.repo / '.git/info/exclude').write_text('Makefile\n', encoding='utf-8')
                (self.repo / 'Makefile').write_text('verify:\n\t@true\n', encoding='utf-8')
                evening.stage('sample/repo')
                evening.stage('sample/repo')
                self.assertEqual([cmd[2] for cmd in commands], ['create', 'upload'])
                self.assertIn('--draft', commands[0])
                self.assertEqual(uploads, {f'ready-{tip}.bundle'})
                self.assertEqual(evening.git('rev-parse', 'refs/remotes/origin/' + evening.BRANCH), self.base)
                self.assertEqual(subprocess.check_output(['git', 'status', '--porcelain'], text=True), '')
        finally:
            os.chdir(before)
