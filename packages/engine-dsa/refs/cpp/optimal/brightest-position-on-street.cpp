int solve(vector<vector<int>>& lights) {
    map<int, int> diff;
    for (auto& l : lights) {
        diff[l[0] - l[1]] += 1;
        diff[l[0] + l[1] + 1] -= 1;
    }
    int bright = 0, best = -1, answer = 0;
    for (auto& [p, d] : diff) {
        bright += d;
        if (bright > best) {
            best = bright;
            answer = p;
        }
    }
    return answer;
}
