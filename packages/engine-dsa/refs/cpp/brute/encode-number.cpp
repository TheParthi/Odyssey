string solve(int num) {
    string code;
    for (int i = 0; i < num; i++) {
        int k = (int)code.size() - 1;
        while (k >= 0 && code[k] == '1') { code[k] = '0'; k--; }
        if (k < 0) code.insert(code.begin(), '0');
        else code[k] = '1';
    }
    return code;
}
