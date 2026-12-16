class Solution {
    void fft(double[] re, double[] im, int sign) {
        int n = re.length;
        if (n == 1) return;
        double[] er = new double[n / 2], ei = new double[n / 2], or = new double[n / 2], oi = new double[n / 2];
        for (int j = 0; j < n / 2; j++) { er[j] = re[2 * j]; ei[j] = im[2 * j]; or[j] = re[2 * j + 1]; oi[j] = im[2 * j + 1]; }
        fft(er, ei, sign); fft(or, oi, sign);
        for (int k = 0; k < n / 2; k++) {
            double ang = sign * 2 * Math.PI * k / n, c = Math.cos(ang), s = Math.sin(ang);
            double tr = c * or[k] - s * oi[k], ti = c * oi[k] + s * or[k];
            re[k] = er[k] + tr; im[k] = ei[k] + ti;
            re[k + n / 2] = er[k] - tr; im[k + n / 2] = ei[k] - ti;
        }
    }
    public int[] solve(int[] poly1, int[] poly2) {
        int len = poly1.length + poly2.length - 1, size = 1;
        while (size < len) size *= 2;
        double[] ar = new double[size], ai = new double[size], br = new double[size], bi = new double[size];
        for (int i = 0; i < poly1.length; i++) ar[i] = poly1[i];
        for (int i = 0; i < poly2.length; i++) br[i] = poly2[i];
        fft(ar, ai, -1); fft(br, bi, -1);
        double[] cr = new double[size], ci = new double[size];
        for (int i = 0; i < size; i++) { cr[i] = ar[i] * br[i] - ai[i] * bi[i]; ci[i] = ar[i] * bi[i] + ai[i] * br[i]; }
        fft(cr, ci, 1);
        int[] out = new int[len];
        for (int i = 0; i < len; i++) out[i] = (int) Math.round(cr[i] / size);
        return out;
    }
}
