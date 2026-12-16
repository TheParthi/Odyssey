string solve(int N) {
    string digits = to_string(llabs((long long)N));
    int sum = 0;
    for (char ch : digits) sum += ch - '0';
    bool byThree = sum % 3 == 0;
    char last = digits.back();
    bool byFive = last == '0' || last == '5';
    if (byThree && byFive) return "Both";
    if (byThree) return "Three";
    if (byFive) return "Five";
    return "None";
}
