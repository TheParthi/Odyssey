static bool isPair(char a, char b) {
    return (a == '(' && b == ')') || (a == '[' && b == ']') || (a == '{' && b == '}');
}

bool solve(string& s) {
    string rest = s;
    while (true) {
        size_t k = 0;
        while (k + 1 < rest.size() && !isPair(rest[k], rest[k + 1])) k++;
        if (k + 1 >= rest.size()) return rest.empty();
        rest = rest.substr(0, k) + rest.substr(k + 2);
    }
}
