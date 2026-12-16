class Solution {
    public int solve(int[] books) {
        long best = 0;
        for (int r = 0; r < books.length; r++) {
            long take = books[r];
            long total = take;
            for (int j = r - 1; j >= 0 && take > 1; j--) {
                take = Math.min(books[j], take - 1);
                total += take;
            }
            best = Math.max(best, total);
        }
        return (int) best;
    }
}
