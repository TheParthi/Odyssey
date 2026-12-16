struct StudentRec {
    int roll;
    string name;
};

static string printStudent(const StudentRec* p) {
    return p->name + "\n" + to_string(p->roll);
}

string solve(int roll, string& name) {
    StudentRec s{roll, name};
    return printStudent(&s);
}
