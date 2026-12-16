static int prec(char c) {
    if (c == '+' || c == '-') return 1;
    if (c == '*' || c == '/') return 2;
    if (c == '^') return 3;
    return 0;
}

string solve(string& s) {
    string stack, out;
    for (char ch : s) {
        if (ch >= 'a' && ch <= 'z') {
            out += ch;
        } else if (ch == '(') {
            stack.push_back(ch);
        } else if (ch == ')') {
            while (stack.back() != '(') { out += stack.back(); stack.pop_back(); }
            stack.pop_back();
        } else {
            while (!stack.empty()) {
                char top = stack.back();
                bool popsFirst = prec(top) > prec(ch) || (prec(top) == prec(ch) && ch != '^');
                if (!popsFirst) break;
                out += top;
                stack.pop_back();
            }
            stack.push_back(ch);
        }
    }
    while (!stack.empty()) { out += stack.back(); stack.pop_back(); }
    return out;
}
