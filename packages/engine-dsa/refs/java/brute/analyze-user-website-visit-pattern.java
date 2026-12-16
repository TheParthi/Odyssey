import java.util.*;

class Solution {
    public String[] solve(String[] username, int[] timestamp, String[] website) {
        Integer[] order = new Integer[username.length];
        for (int i = 0; i < order.length; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Integer.compare(timestamp[a], timestamp[b]));
        Map<String, List<String>> byUser = new LinkedHashMap<>();
        for (int i : order) byUser.computeIfAbsent(username[i], u -> new ArrayList<>()).add(website[i]);
        String[] best = null;
        int bestScore = 0;
        for (List<String> sites : byUser.values()) {
            for (int a = 0; a < sites.size(); a++) {
                for (int b = a + 1; b < sites.size(); b++) {
                    for (int c = b + 1; c < sites.size(); c++) {
                        String[] pattern = { sites.get(a), sites.get(b), sites.get(c) };
                        int s = 0;
                        for (List<String> other : byUser.values()) {
                            int step = 0;
                            for (String site : other) {
                                if (step < 3 && site.equals(pattern[step])) step++;
                            }
                            if (step == 3) s++;
                        }
                        if (s > bestScore || (s == bestScore && join(pattern).compareTo(join(best)) < 0)) {
                            best = pattern;
                            bestScore = s;
                        }
                    }
                }
            }
        }
        return best;
    }

    private String join(String[] p) {
        return p[0] + " " + p[1] + " " + p[2];
    }
}
