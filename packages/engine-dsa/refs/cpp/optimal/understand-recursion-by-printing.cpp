void traceRec(int k, vector<string>& out) {
    out.push_back("enter " + to_string(k));
    if (k > 0) traceRec(k - 1, out);
    out.push_back("exit " + to_string(k));
}

vector<string> solve(int n) {
    vector<string> out;
    traceRec(n, out);
    return out;
}
