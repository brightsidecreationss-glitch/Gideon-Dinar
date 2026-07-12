import { openDB } from 'idb';

const DB_NAME = 'dinar-course-manager';
const DB_VERSION = 1;

let dbPromise;

export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const courses = db.createObjectStore('courses', { keyPath: 'id', autoIncrement: true });
        courses.createIndex('archived', 'archived');

        const students = db.createObjectStore('students', { keyPath: 'id', autoIncrement: true });
        students.createIndex('course_id', 'course_id');

        const materials = db.createObjectStore('materials', { keyPath: 'id', autoIncrement: true });
        materials.createIndex('course_id', 'course_id');

        const assignments = db.createObjectStore('assignments', { keyPath: 'id', autoIncrement: true });
        assignments.createIndex('course_id', 'course_id');

        const grades = db.createObjectStore('grades', { keyPath: 'key' });
        grades.createIndex('assignment_id', 'assignment_id');
        grades.createIndex('student_id', 'student_id');

        const readings = db.createObjectStore('readings', { keyPath: 'id', autoIncrement: true });
        readings.createIndex('course_id', 'course_id');

        db.createObjectStore('files', { keyPath: 'id', autoIncrement: true });
      },
    });
  }
  return dbPromise;
}

export function nowIso() {
  return new Date().toISOString();
}
