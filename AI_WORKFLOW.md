# How I worked

I opened a new chat in Cursor and told the agent to start from scratch. The opening prompt was:

> I am about to give you some requirements and build them exactly as stated. Make sure to add any needed units tests and make sure all test pass. After run bugbot and thermos to find and address any issues found. Make sure unit test still pass. And repeat that loop until bugs and the requirements are met. Make sure all unit tests pass then run the app and smoke test it. Ingest the general instruction and guidelines from here.

I used Grok 4.7 for the first plan. That model did the heavy planning. Then GPT-6.3 Astra, Gemini Neon, and Fable 5.2 reviewed the plan. The plan was already mostly written, so those reviews were smaller. After that I used Auto for the build. Auto picked a model for each task.

## What I asked for in the chat

The first message included the full Ajaia assignment. I asked the agent to read the general instructions and guidelines. Before any code was written, I asked it to review and improve the plan several times. During planning I corrected the clock. The portal timer was already running. The remaining time had to cover deploy, recording, and submission.

I approved the plan as written. I told the agent not to edit the plan file. During the build I added these delivery requirements:

- After the code was complete, launch the app and smoke-test every requirement.
- Set up Azure while that smoke test ran.
- Put the walkthrough video on YouTube.
- Put the repo on GitHub and make it public.
- Open a pull request from the feature branch into `main`. The public repo should show the app, not only the baseline.
- Put the submission files in a Google Drive folder. The requirements ask for a shareable package.

## How I used the agent

The agent drafted the plan. It read Ajaia's public assessment guidelines. It built the Next.js editor and wrote the unit tests. It ran repeated Bugbot and Thermos reviews, fixed the findings, and reran lint, typecheck, tests, and the production build. I made the scope calls:

- Mocked demo sign-in
- One shared dataset, so sharing works across browsers
- Import `.txt`, `.md`, and `.pdf` into a new editable document
- Owner and editor sharing for the core demo
- No generated stand-in for me or for the product UI

The repo is public at [https://github.com/pwilki01/ajaia-docs](https://github.com/pwilki01/ajaia-docs).

## Pull request

Work stays on `feat/ajaia-docs-mvp` until the review fixes, tests, and submission docs are committed. That commit includes the untracked files the app imports. Then I open a pull request from `feat/ajaia-docs-mvp` into `main` and merge it. The public default branch then shows the app. The live URL and Drive folder come after deploy and verification.
