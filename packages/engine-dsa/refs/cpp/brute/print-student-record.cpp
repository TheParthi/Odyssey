struct StudentRec { int roll; string name; };

string solve(int roll, string& name) {
    StudentRec memory[1] = { { roll, name } };
    StudentRec* p = &memory[0];
    StudentRec copy = *p;
    vector<string> lines;
    lines.push_back(copy.name);
    lines.push_back(to_string(copy.roll));
    return lines[0] + "\n" + lines[1];
}
