class Solution {
    private int countDigits(long m) {
        int c = 0;
        while (m > 0) {
            m /= 10;
            c++;
        }
        return c;
    }

    private long rev(long m) {
        if (m < 10) return m;
        long last = m % 10;
        int size = countDigits(m);
        long rest = rev(m / 10);
        long scale = 1;
        for (int k = 1; k < size; k++) scale *= 10;
        return last * scale + rest;
    }

    public int solve(int n) {
        return (int) rev(n);
    }
}
