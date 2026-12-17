# The chat model

`talk.txt` holds every answer the chat can give and the questions that lead to it. The notes at the top of the file explain the format.

To change what it says:

1. Edit `talk.txt`. Give a new answer at least five differently worded questions.
2. Add two or three other questions for it to `checks.txt`. Never copy them from `talk.txt`, or the score means nothing.
3. Train it again:

   ```sh
   pip install torch numpy safetensors huggingface_hub
   python model/train.py --test
   ```

   It takes about five minutes on a laptop GPU and writes `src/chat/model.json` and `src/chat/model.bin`.
4. `npm run check:chat -- -v` scores the result in JavaScript and lists every wrong answer. Everything under `[must]` has to be right.

When the facts change (a new job, a new year at school), the answers here have to change too. Nothing updates them by itself.

The starting weights are `paraphrase-MiniLM-L3-v2` from Sentence Transformers (Apache 2.0). The questions it should not answer come partly from the TREC question set, which the script downloads.
