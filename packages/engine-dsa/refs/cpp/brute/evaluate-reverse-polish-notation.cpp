int solve(vector<string>& tokens) {
    vector<string> t = tokens;
    auto isOp = [](const string& s) { return s == "+" || s == "-" || s == "*" || s == "/"; };
    while (t.size() > 1) {
        size_t k = 0;
        while (!isOp(t[k])) k++;
        long long a = stoll(t[k - 2]);
        long long b = stoll(t[k - 1]);
        long long v;
        if (t[k] == "+") v = a + b;
        else if (t[k] == "-") v = a - b;
        else if (t[k] == "*") v = a * b;
        else v = a / b;
        t.erase(t.begin() + (k - 2), t.begin() + (k + 1));
        t.insert(t.begin() + (k - 2), to_string(v));
    }
    return (int)stoll(t[0]);
}
