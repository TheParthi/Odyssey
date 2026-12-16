string solve(string& expr) {
    vector<int> signs = {1};
    int sign = 1;
    string out;
    for (char ch : expr) {
        if (ch == '+') sign = 1;
        else if (ch == '-') sign = -1;
        else if (ch == '(') { signs.push_back(signs.back() * sign); sign = 1; }
        else if (ch == ')') signs.pop_back();
        else {
            int eff = signs.back() * sign;
            if (!out.empty()) out += eff == 1 ? '+' : '-';
            out += ch;
        }
    }
    return out;
}
