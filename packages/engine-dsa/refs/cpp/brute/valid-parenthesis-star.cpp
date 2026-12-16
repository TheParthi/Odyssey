bool solve(string& s) {
    int stars = count(s.begin(), s.end(), '*');
    long long limit = 1;
    for (int i = 0; i < stars; i++) limit *= 3;
    for (long long code = 0; code < limit; code++) {
        long long c = code;
        int open = 0;
        for (char ch : s) {
            char x = ch;
            if (ch == '*') {
                int pick = c % 3;
                x = pick == 0 ? ' ' : pick == 1 ? '(' : ')';
                c /= 3;
            }
            if (x == '(') open++;
            if (x == ')') open--;
            if (open < 0) break;
        }
        if (open == 0) return true;
    }
    return false;
}
