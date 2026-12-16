int solve(string& expression) {
    string e = expression;
    while (e.find('(') != string::npos) {
        size_t open = e.rfind('(');
        size_t close = e.find(')', open);
        string op = e.substr(open - 3, 3);
        string inner = e.substr(open + 1, close - open - 1);
        size_t comma = inner.find(',');
        long long a = stoll(inner.substr(0, comma));
        long long b = stoll(inner.substr(comma + 1));
        long long v;
        if (op == "add") v = a + b;
        else if (op == "sub") v = a - b;
        else if (op == "mul") v = a * b;
        else v = a / b;
        e = e.substr(0, open - 3) + to_string(v) + e.substr(close + 1);
    }
    return (int) stoll(e);
}
