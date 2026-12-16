string solve(string& N) {
    size_t dot = N.find('.');
    string whole = dot == string::npos ? N : N.substr(0, dot);
    string frac = dot == string::npos ? "" : N.substr(dot + 1);
    string kept = whole + (frac + "000").substr(0, 3);
    vector<int> digits;
    for (char ch : kept) digits.push_back(ch - '0');
    int third = digits.back();
    digits.pop_back();
    int i = (int) digits.size() - 1;
    int carry = third >= 5 ? 1 : 0;
    while (carry == 1 && i >= 0) {
        if (digits[i] == 9) {
            digits[i] = 0;
            i = i - 1;
        } else {
            digits[i] = digits[i] + 1;
            carry = 0;
        }
    }
    if (carry == 1) digits.insert(digits.begin(), 1);
    int k = (int) digits.size() - 2;
    string printed;
    for (int j = 0; j < k; j++) printed += char('0' + digits[j]);
    printed += '.';
    for (int j = k; j < (int) digits.size(); j++) printed += char('0' + digits[j]);
    return printed;
}
