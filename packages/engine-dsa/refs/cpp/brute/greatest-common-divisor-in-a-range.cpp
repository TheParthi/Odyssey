vector<int> solve(int a, int b, vector<vector<int>>& queries) {
    vector<int> answers;
    for (auto& q : queries) {
        int low = q[0], high = q[1];
        int found = -1;
        for (int d = min(high, min(a, b)); d >= low; d--) {
            if (a % d == 0 && b % d == 0) {
                found = d;
                break;
            }
        }
        answers.push_back(found);
    }
    return answers;
}
