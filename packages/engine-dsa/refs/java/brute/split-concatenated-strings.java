class Solution {
    public String solve(String[] strs) {
        String best = "";
        for (int mask = 0; mask < (1 << strs.length); mask++) {
            StringBuilder sb = new StringBuilder();
            for (int k = 0; k < strs.length; k++) sb.append(((mask >> k) & 1) != 0 ? new StringBuilder(strs[k]).reverse().toString() : strs[k]);
            String loop = sb.toString();
            for (int cut = 0; cut < loop.length(); cut++) {
                String cand = loop.substring(cut) + loop.substring(0, cut);
                if (cand.compareTo(best) > 0) best = cand;
            }
        }
        return best;
    }
}
