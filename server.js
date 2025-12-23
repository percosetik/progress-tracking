const express = require('express');
const mysql = require('mysql2');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('.')); // Статические файлы

const db = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'qwerty123',
    database: process.env.DB_NAME || 'progress_tracking',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Получить список всех студентов
app.get('/api/students', (req, res) => {
    const sql = `
    SELECT s.student_id, s.first_name, s.last_name, sg.group_name
    FROM students s
    LEFT JOIN student_groups sg ON s.group_id = sg.group_id
    ORDER BY sg.group_name, s.last_name
  `;
    db.query(sql, (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'DB error', details: err.message });
        }
        res.json(rows);
    });
});

// Получить оценки конкретного студента
app.get('/api/students/:id/grades', (req, res) => {
    const studentId = req.params.id;
    const sql = `
    SELECT subj.subject_name, g.grade, g.assessment_type, g.grade_date
    FROM grades g
    JOIN subjects subj ON g.subject_id = subj.subject_id
    WHERE g.student_id = ?
    ORDER BY g.grade_date DESC
  `;
    db.query(sql, [studentId], (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'DB error', details: err.message });
        }
        res.json(rows);
    });
});

// Добавить новую оценку
app.post('/api/grades', (req, res) => {
    const { student_id, subject_id, grade, assessment_type, grade_date } = req.body;
    const sql = `
    INSERT INTO grades (student_id, subject_id, grade, assessment_type, grade_date)
    VALUES (?, ?, ?, ?, ?)
  `;
    db.query(sql, [student_id, subject_id, grade, assessment_type, grade_date], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: 'DB error', details: err.message });
        }
        res.status(201).json({ grade_id: result.insertId });
    });
});

// Главная страница
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
