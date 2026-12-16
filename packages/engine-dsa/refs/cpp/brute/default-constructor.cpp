vector<Result> solve(int count) {
    vector<Result> made;
    for (int k = 0; k < count; k++) {
        Result s;
        s.age = 0;
        made.push_back(s);
    }
    return made;
}
