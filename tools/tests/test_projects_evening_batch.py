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
