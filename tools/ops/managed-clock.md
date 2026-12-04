# Run the evening studio with the laptop off

**Already live:** GitHub-hosted runners select a topic from the [reviewed rotation](../projects-evening-publisher.md#the-topic-rotation), build the app, test it and push the checked commits to the delivery branch. No local process, open chat, daily prompt or model key is required. **20:00 IST is the target, not a guarantee.** On December 3 the [native 8 PM event](https://github.com/ifeelxraj/projects/actions/runs/47154103111) finally started at **22:14 IST**. It correctly skipped the edition already published by the [earlier hosted recovery](https://github.com/ifeelxraj/projects/actions/runs/47149850716).

On December 4, the four native runs visible by 21:12 IST were all **before** the preparation window; their green status was not a push. One [hosted recovery](https://github.com/ifeelxraj/projects/actions/runs/47367891123) published the checked branch. The [native clock](../projects-evening-publisher.md) now names Delhi explicitly, adds a UTC coverage check every four hours and records the actual planner time. This improves recovery opportunities without an external account; it doesn't make GitHub timers independent or change bot PR policy.

## One-time setup for an independent managed clock

Choose **one** of the following in a cloud account you control. Both work with your devices switched off. No VPS or shell commands. The external schedule isn't active until **you authorize and publish it in that account**. Check the provider's plan and limits before enabling it.

**Import into n8n Cloud:**

1. Open a new workflow in **n8n Cloud**, choose **Import from File**, and import [`projects-evening-cloud-clock.json`](projects-evening-cloud-clock.json) (use GitHub's **Download raw file**). The template is inactive and contains no account credentials.
2. Open **Wake the GitHub studio** and bind a private **GitHub API** credential in the provider's credential manager. The dispatch endpoint needs **Actions: write** for `ifeelxraj/projects`; the external clock does **not** need Contents: write, pull-request write, organization admin, or an account-wide classic credential. Actions: write can operate other workflows in that repository too, so use a trusted provider and a repository-scoped credential, renew it before expiry, and never put it in the workflow JSON, a URL, a commit or chat.
3. Check that **Delhi clock** shows **19:25** and **20:05**, with workflow timezone **Asia/Kolkata**. **Publish/activate** the workflow. The first tick can prepare tonight's project before 8; the second is a catch-up. The actual publisher still enforces 20:00 and all checks.

**Browser sign-in alternative (Pipedream):** use two daily **Schedule** triggers (or two scheduled workflows) at **13:55 UTC** and **14:35 UTC**. For each, connect GitHub via the provider's consent screen and use [GitHub → Create Workflow Dispatch](https://github.com/PipedreamHQ/pipedream/blob/master/components/github/actions/create-workflow-dispatch/create-workflow-dispatch.mjs). Set **Repository** `ifeelxraj/projects`, **Workflow** `evening-cloud-clock.yml`, **Ref** `main`, **Inputs** empty. Deploy/enable the schedule. Review the provider's requested access; if its OAuth grant is broader than you permit, use the scoped option above. Do not enable both providers.

### Check what actually happened

- First look in the **external scheduler's execution history**. A manual test demonstrates the connection, not that a recurring schedule is enabled. A first *scheduled* tick there verifies activation. Disable/unpublish it there to stop the backup.
- Next look for [**Evening studio cloud wake-up**](https://github.com/ifeelxraj/projects/actions/workflows/evening-cloud-clock.yml) on `main`. This separate workflow uses GitHub's ephemeral job token to send **one fixed event** to the existing studio. No checkout or code execution from a candidate. It does not generate commits itself. Testing this endpoint **can publish a missing due edition**.
- In [**Evening project studio**](https://github.com/ifeelxraj/projects/actions/workflows/evening-commit-push.yml), open the resulting **independent clock** run and check **publish** and the remote branch. If a date is already recorded, a skipped publish is correct. Neither an HTTP success nor a green relay alone means an edition was pushed. Native timers stay on.

### To get unattended profile credit as well as a branch push

The last edition's [delivery job](https://github.com/ifeelxraj/projects/actions/runs/47149850716/job/144410935677) could push but was **not permitted to create a PR**. If you want the bot to open its checked PRs, a repository administrator can review **[Settings → Actions → General](https://github.com/ifeelxraj/projects/settings/actions) → Workflow permissions → Allow GitHub Actions to create and approve pull requests → Save**. Leave the default token permissions and branch protections alone. The setting permits more than creation; this workflow never approves a PR and still requires green checks. Organization policy, pending workflow approvals or required human reviews can still require a maintainer. If the setting stays off, branch pushes still work, but branch-only commits are not a default-branch landing.
