import os 
from flask import Flask, render_template, request, jsonify
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

def get_db_connection():
    conn = psycopg2.connect(os.getenv("DATABASE_URL"))
    return conn

def init_db():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS movies(
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            release_year INTEGER NOT NULL,
            genre VARCHAR(100) NOT NULL,
            status VARCHAR(50) NOT NULL DEFAULT 'Do obejrzenia',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    conn.commit()
    cur.close()
    conn.close()

init_db()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/movies', methods=['GET'])
def get_movies():
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute("SELECT * FROM movies ORDER BY created_at DESC;")
        movies = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify(movies)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/movies', methods=['POST'])
def add_movie():
    data = request.json
    title = data.get('title')
    release_year = data.get('release_year')
    genre = data.get('genre')
    status = data.get('status', 'Do obejrzenia')

    if not title or not release_year or not genre:
        return jsonify({"error": "Wszystkie pola są wymagane!"}), 400

    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO movies (title, release_year, genre, status)
            VALUES (%s, %s, %s, %s) RETURNING id;
            """,
            (title, release_year, genre, status)
        )
        movie_id = cur.fetchone()[0]
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({"id": movie_id, "message": "Film dodany pomyślnie!"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/movies/<int:movie_id>', methods=['PUT'])
def update_movie(movie_id):
    data = request.json
    new_status = data.get('status')

    if not new_status:
        return jsonify({"error": "Status jest wymagany"}), 400

    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute(
            "UPDATE movies SET status = %s WHERE id = %s;",
            (new_status, movie_id)
        )
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({"message": "Status zaktualizowany!"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/movies/<int:movie_id>', methods=['DELETE'])
def delete_movie(movie_id):
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("DELETE FROM movies WHERE id = %s;", (movie_id,))
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({"message": "Film usunięty"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)

