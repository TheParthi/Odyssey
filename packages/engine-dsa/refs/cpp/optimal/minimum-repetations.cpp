int solve(string& a, string& b) {
    int q = (b.size() + a.size() - 1) / a.size();
    string rep;
    for (int i = 0; i < q; i++) rep += a;
    if (rep.find(b) != string::npos) return q;
    if ((rep + a).find(b) != string::npos) return q + 1;
    return -1;
}
