string solve(string& s, vector<vector<int>>& shift) {
    long long net = 0;
    for (auto& sh : shift) net += sh[0] == 1 ? sh[1] : -sh[1];
    long long n = s.size();
    if (n == 0) return s;
    long long r = ((net % n) + n) % n;
    return s.substr(n - r) + s.substr(0, n - r);
}
