static void goTLB(vector<int>& reg, vector<int>& exp, int ec, int i, bool onExpress, long long cost, vector<long long>& best) {
    if (i == (int)reg.size()) return;
    long long viaRegular = cost + reg[i];
    if (best[i] == -1 || viaRegular < best[i]) best[i] = viaRegular;
    goTLB(reg, exp, ec, i + 1, false, viaRegular, best);
    long long viaExpress = cost + (onExpress ? 0 : ec) + exp[i];
    if (viaExpress < best[i]) best[i] = viaExpress;
    goTLB(reg, exp, ec, i + 1, true, viaExpress, best);
}

vector<int> solve(vector<int>& regular, vector<int>& express, int expressCost) {
    vector<long long> best(regular.size(), -1);
    goTLB(regular, express, expressCost, 0, false, 0, best);
    vector<int> out;
    for (long long b : best) out.push_back((int)b);
    return out;
}
