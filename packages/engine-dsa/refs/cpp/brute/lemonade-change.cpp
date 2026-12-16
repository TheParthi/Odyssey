bool serve(const vector<int>& bills, int i, int fives, int tens) {
    if (i == (int)bills.size()) return true;
    int b = bills[i];
    if (b == 5) return serve(bills, i + 1, fives + 1, tens);
    if (b == 10) return fives > 0 && serve(bills, i + 1, fives - 1, tens + 1);
    if (tens > 0 && fives > 0 && serve(bills, i + 1, fives - 1, tens - 1)) return true;
    return fives >= 3 && serve(bills, i + 1, fives - 3, tens);
}

bool solve(vector<int>& bills) {
    return serve(bills, 0, 0, 0);
}
