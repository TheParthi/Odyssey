class Solution {
    public int solve(int primeOne, int primeTwo) {
        int limit = primeOne * primeTwo;
        boolean[] can = new boolean[limit + 1];
        can[0] = true;
        int last = 0;
        for (int x = 1; x <= limit; x++) {
            can[x] = (x >= primeOne && can[x - primeOne]) || (x >= primeTwo && can[x - primeTwo]);
            if (!can[x]) last = x;
        }
        return last;
    }
}
