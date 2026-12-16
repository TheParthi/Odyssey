vector<int> solve(string& s) {
    int v = 0, c = 0, d = 0, sp = 0;
    for (unsigned char ch : s) {
        int low = ch | 32;
        bool letter = low >= 97 && low <= 122;
        if (ch == 32) sp++;
        else if (ch >= 48 && ch <= 57) d++;
        else if (letter && string("aeiou").find((char)low) != string::npos) v++;
        else if (letter) c++;
    }
    return {v, c, d, sp};
}
