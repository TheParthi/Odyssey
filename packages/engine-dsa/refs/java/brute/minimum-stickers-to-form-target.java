class Solution {
    private static final int INF = Integer.MAX_VALUE / 2;
    private String[] stickers;

    private int go(String need) {
        if (need.isEmpty()) return 0;
        int best = INF;
        for (String st : stickers) {
            if (st.indexOf(need.charAt(0)) < 0) continue;
            StringBuilder rest = new StringBuilder(need);
            for (char ch : st.toCharArray()) {
                int at = rest.indexOf(String.valueOf(ch));
                if (at >= 0) rest.deleteCharAt(at);
            }
            int sub = go(rest.toString());
            if (sub + 1 < best) best = sub + 1;
        }
        return best;
    }

    public int solve(String[] stickers, String target) {
        this.stickers = stickers;
        char[] letters = target.toCharArray();
        java.util.Arrays.sort(letters);
        int total = go(new String(letters));
        return total >= INF ? -1 : total;
    }
}
