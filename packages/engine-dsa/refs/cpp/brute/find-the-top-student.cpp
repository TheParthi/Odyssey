Result solve(vector<Student>& students) {
    double highest = -1;
    for (size_t i = 0; i < students.size(); i++) highest = max(highest, students[i].marks);
    for (size_t j = 0; j < students.size(); j++) {
        if (students[j].marks == highest) {
            Result r; r.name = students[j].name; r.marks = students[j].marks;
            return r;
        }
    }
    return {};
}
