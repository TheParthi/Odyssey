static int prec(char c) {
    if (c == '+' || c == '-') return 1;
    if (c == '*' || c == '/') return 2;
    return 0;
}

string solve(string& s) {
    string stack, out;
    for (int i = (int)s.size() - 1; i >= 0; i--) {
        char ch = s[i];
        if (ch >= 'a' && ch <= 'z') {
            out += ch;
        } else if (ch == ')') {
            stack.push_back(ch);
        } else if (ch == '(') {
            while (stack.back() != ')') { out += stack.back(); stack.pop_back(); }
            stack.pop_back();
        } else {
            while (!stack.empty() && prec(stack.back()) > prec(ch)) { out += stack.back(); stack.pop_back(); }
            stack.push_back(ch);
        }
    }
    while (!stack.empty()) { out += stack.back(); stack.pop_back(); }
    reverse(out.begin(), out.end());
    return out;
}
