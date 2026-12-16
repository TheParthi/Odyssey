class Solution {
    public double solve(int P, int D) {
        long off = 0;
        for (int k = 0; k < D; k++) off += P;
        long pay = 100L * P - off;
        return pay / 100.0;
    }
}
