vector<int> solve(vector<int>& arr) {
    vector<int> a(arr);
    double h = a.size() / 2.0;
    for (int i = 0; i < (int)a.size(); i++) {
        double lim = i < h ? h : a.size();
        for (int j = i + 1; j < lim; j++) {
            if ((i < h && a[j] < a[i]) || (i >= h && a[j] > a[i])) swap(a[i], a[j]);
        }
    }
    return a;
}
