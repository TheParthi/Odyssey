vector<int> solve(int a, int b) {
    vector<int> path = {b};
    long long x = b;
    while (x > a) {
        if (x % 2 == 0) x /= 2;
        else if (x % 10 == 1) x = (x - 1) / 10;
        else return {};
        path.push_back((int)x);
    }
    if (x != a) return {};
    reverse(path.begin(), path.end());
    return path;
}
