# Password Strength Analyzer

A web tool that rates passwords as Weak, Medium or Strong as you type. It checks length, letters, numbers, symbols and common words, suggests stronger options and flags reused passwords using salted PBKDF2 hashing. Built with HTML, CSS, JavaScript, Python (Flask) and SQLite.

## Run it with the backend

```
pip install -r requirements.txt
python app.py
```

Then open http://127.0.0.1:5000
