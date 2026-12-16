class Solution {
    public int solve(int primeOne, int primeTwo) {
        int x = primeOne * primeTwo;
        boolean ok = true;
        while (ok) {
            x--;
            ok = false;
            for (int a = 0; a <= x; a += primeOne) {
                if ((x - a) % primeTwo == 0) ok = true;
            }
        }
        return x;
    }
}
