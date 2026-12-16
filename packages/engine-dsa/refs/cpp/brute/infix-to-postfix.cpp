static int precOf(char c) {
    if (c == '+' || c == '-') return 1;
    if (c == '*' || c == '/') return 2;
    if (c == '^') return 3;
    return 0;
}

static string convertPost(const string& e) {
    int depth = 0, cut = -1;
    for (int k = 0; k < (int)e.size(); k++) {
        char ch = e[k];
        if (ch == '(') depth++;
        else if (ch == ')') depth--;
        int p = precOf(ch);
        if (depth == 0 && p > 0) {
            if (cut < 0 || p < precOf(e[cut]) || (p == precOf(e[cut]) && ch != '^')) cut = k;
        }
    }
    if (cut >= 0) return convertPost(e.substr(0, cut)) + convertPost(e.substr(cut + 1)) + e[cut];
    if (!e.empty() && e[0] == '(') return convertPost(e.substr(1, e.size() - 2));
    return e;
}

string solve(string& s) {
    return convertPost(s);
}
