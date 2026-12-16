class Solution {
    String target; String[] words; int[] costs;
    long cheapest(int i) {
        if (i == target.length()) return 0;
        long best = -1;
        for (int w = 0; w < words.length; w++) {
            if (target.startsWith(words[w], i)) {
                long rest = cheapest(i + words[w].length());
                if (rest != -1 && (best == -1 || costs[w] + rest < best)) best = costs[w] + rest;
            }
        }
        return best;
    }
    public int solve(String target, String[] words, int[] costs) { this.target = target; this.words = words; this.costs = costs; return (int) cheapest(0); }
}
