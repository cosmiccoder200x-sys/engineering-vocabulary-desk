# Engineering Vocabulary Desk

A searchable, interactive handbook for learning the language of modern software engineering. Browse **1,048 technical terms** across computer science, software development, AI/ML, data, systems, startups, and professional communication.

**[Open the live Vocabulary Desk](https://cosmiccoder200x-sys.github.io/engineering-vocabulary-desk/)**

The desk is designed for practical understanding: learn a term, connect it to related ideas, and practise explaining it in an interview or engineering discussion.

## What you can do

- **Search** terms by name or related content.
- **Filter** by 30 engineering domains and four difficulty levels: Beginner, Intermediate, Advanced, and Expert.
- **Study in different modes:** Reference, Flashcards, Bookmarks, Learned, and Comparisons and project practice.
- **Bookmark** terms to revisit and mark terms as learned to track your progress.
- **Learn in context:** entries include a plain-English meaning, why the concept matters, an example, a review prompt, related terms, and an interview question.

## A practical way to use it

1. Choose one domain you are currently working with.
2. Try to explain a term in your own words before reading the entry.
3. Check the example and related term; explain how they connect.
4. Use the interview question as a short active-recall prompt.
5. Bookmark confusing terms and revisit them later.

Aim to explain concepts clearly and apply them to a real design or debugging decision. Memorising labels alone is not the goal.

## Domains

The handbook covers:

- Computer science fundamentals
- Programming paradigms
- Data structures and algorithms
- Software engineering
- Frontend, backend, and full-stack development
- APIs and networking
- Databases and data modelling
- Authentication and authorisation
- Operating systems
- System design and distributed systems
- Cloud computing and DevOps/CI/CD
- Cybersecurity
- Git and open-source development
- Testing and debugging
- Architecture and design patterns
- AI/ML, deep learning, and generative AI
- Agents, MCP, and retrieval-augmented generation (RAG)
- Data science and data engineering
- Performance optimisation
- Production engineering and scalability
- UI/UX and product development
- SaaS and technology startups
- Technical project management
- Hackathons and technical competitions
- Engineering communication

## Run it locally

This is a static HTML project. No package installation or build step is required.

1. Download or clone this repository.
2. Open `index.html` in a modern browser.

The same page is also available as `Vocabulary-Desk.html`.

## Repository files

| File | Purpose |
| --- | --- |
| `index.html` | Entry point served by GitHub Pages |
| `Vocabulary-Desk.html` | Named copy of the standalone handbook |

## Deployment

The public site is hosted with GitHub Pages from the repository's `main` branch:

**https://cosmiccoder200x-sys.github.io/engineering-vocabulary-desk/**

## Contributing

Suggestions and corrections are welcome. When reporting an issue, include:

- The term or page area involved
- What seems unclear or incorrect
- A source or example when proposing a technical correction
- The wording or behaviour you expected

Please keep explanations accurate, concise, and useful in real engineering conversations. Avoid adding jargon where plain language is clearer.

## Project status

The interactive handbook currently contains **1,048 entries**. The repository is a static reference and learning tool; it does not require a server or account to open the published page.

## Interactive concept playground

Open [the 60 interactive labs](https://cosmiccoder200x-sys.github.io/engineering-vocabulary-desk/playground.html). Includes 15 DSA, 10 AI/ML, 10 system design, 8 database, 10 web development and 7 operating systems models. Adjust inputs, step through the trace, play/pause, and predict a trace value. Each lab includes an interview prompt and application; DSA labs include runnable Python and C++ snippets. Some infrastructure simulations are deliberately simplified teaching models. Existing vocabulary bookmarks and learned state remain under the original storage key; playground progress and activity are separate. Theme preference is shared. The 22 supplemental vocabulary entries link to related labs.

To run the playground locally, serve the repository with `python3 -m http.server 8765` and open `http://localhost:8765/playground.html` (ES modules require HTTP). The standalone vocabulary page still works without a server. No backend or runtime API is required.

### Verification

- `node --test tests/models.test.mjs` tests all 60 models and sorting correctness.
- `node tests/examples.mjs` runs the 15 Python and 15 C++ examples (Python 3 and g++ required).
- `npm install --no-save playwright && npx playwright install chromium`, then serve the site and run `node tests/browser.cjs` for browser QA.

The automated workflow runs these checks on pushes and pull requests.

### Release layout audit

The vocabulary desk and playground share a responsive header, colour tokens, theme preference and font families. Browser QA also verifies mode navigation, flashcard geometry, trace controls and six viewport widths (320–1440px). Run `node tests/layout.cjs` with the local HTTP server and Playwright browser installed. Model tests cover all min/max parameter combinations.
