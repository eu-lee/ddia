from fastapi import FastAPI, HTTPException
import random

app = FastAPI()

with open("./data/words_alpha.txt", "r") as data:
    words = data.read().splitlines()

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.get("/random")
def random_word(prefix: str | None = None):
    if not prefix:
        return random.choice(words)

    else:
        candidates = []
        for word in words:
            if word.startswith(prefix):
                candidates.append(word)

        if not candidates:
            raise HTTPException(status_code=404, detail="No match")
        return random.choice(candidates)