Result solve(vector<Student>& students) {
    Student best = students[0];
    for (size_t i = 1; i < students.size(); i++) if (students[i].marks > best.marks) best = students[i];
    Result r; r.name = best.name; r.marks = best.marks;
    return r;
}
