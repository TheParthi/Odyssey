string solve(string& s) {
    string best = s;
    int n = s.size();
    for (int k = 1; k <= n; k++) {
        string a = s.substr(0, k);
        reverse(a.begin(), a.end());
        string front = a + s.substr(k);
        string b = s.substr(n - k);
        reverse(b.begin(), b.end());
        string back = s.substr(0, n - k) + b;
        if (front < best) best = front;
        if (back < best) best = back;
    }
    return best;
}
