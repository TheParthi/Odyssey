string solve(string& s) {
    string a;
    for (char ch : s) {
        if ((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z')) a += ch;
    }
    for (int i = 0; i < (int)a.size(); i++) {
        int m = i;
        for (int j = i + 1; j < (int)a.size(); j++) {
            if (a[j] < a[m]) m = j;
        }
        swap(a[i], a[m]);
    }
    return a;
}
