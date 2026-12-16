vector<Result> solve(vector<int>& roll, vector<string>& names) {
    vector<Result> students(roll.size());
    for (size_t i = 0; i < roll.size(); i++) {
        students[i].roll = roll[i];
        students[i].name = names[i];
    }
    return students;
}
