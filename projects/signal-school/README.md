# Signal School · evidence review studio

Practice reading raw evidence, checking a project contract, and making a defensible handoff. Each course has six named briefs and seven independently measurable gates. Each complete reference pack covers every simultaneous pass/hold profile, not 128 renamed copies of the same answer. Invented evidence only. A course is a review exercise, not professional certification.

From this directory, run `make test demo` with Python 3.9+ and Node 22+. `python3 signal_school_author.py storyboard gallery` prints the reproducible gallery pack as JSON Lines; piping it to `node signal_school_check.mjs --stdin storyboard gallery` independently measures every raw reading and verifies its answer, repair and counterfactual. The generator has no Git integration and does not contact a model.

Start reading at [the scorer](signal_school_engine.mjs) and [course contracts](courses/).
