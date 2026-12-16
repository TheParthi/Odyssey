struct MtpC { double re, im; };
static MtpC mtpAdd(MtpC x, MtpC y) { return {x.re + y.re, x.im + y.im}; }
static MtpC mtpSub(MtpC x, MtpC y) { return {x.re - y.re, x.im - y.im}; }
static MtpC mtpMul(MtpC x, MtpC y) { return {x.re * y.re - x.im * y.im, x.re * y.im + x.im * y.re}; }
static void mtpFft(vector<MtpC>& a, int sign) {
    int n = a.size();
    if (n == 1) return;
    vector<MtpC> ev(n / 2), od(n / 2);
    for (int j = 0; j < n / 2; j++) { ev[j] = a[2 * j]; od[j] = a[2 * j + 1]; }
    mtpFft(ev, sign); mtpFft(od, sign);
    const double PI = acos(-1.0);
    for (int k = 0; k < n / 2; k++) {
        double ang = sign * 2 * PI * k / n;
        MtpC t = mtpMul(MtpC{cos(ang), sin(ang)}, od[k]);
        a[k] = mtpAdd(ev[k], t);
        a[k + n / 2] = mtpSub(ev[k], t);
    }
}
vector<int> solve(vector<int>& poly1, vector<int>& poly2) {
    int len = poly1.size() + poly2.size() - 1, size = 1;
    while (size < len) size *= 2;
    vector<MtpC> a(size, MtpC{0, 0}), b(size, MtpC{0, 0});
    for (size_t i = 0; i < poly1.size(); i++) a[i].re = poly1[i];
    for (size_t i = 0; i < poly2.size(); i++) b[i].re = poly2[i];
    mtpFft(a, -1); mtpFft(b, -1);
    for (int i = 0; i < size; i++) a[i] = mtpMul(a[i], b[i]);
    mtpFft(a, 1);
    vector<int> out(len);
    for (int i = 0; i < len; i++) out[i] = (int)llround(a[i].re / size);
    return out;
}
