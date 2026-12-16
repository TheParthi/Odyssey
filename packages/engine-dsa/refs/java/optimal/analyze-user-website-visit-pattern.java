import java.util.*;

class Solution {
    public String[] solve(String[] username, int[] timestamp, String[] website) {
        int n = username.length;
        Integer[] order = new Integer[n];
        for (int i = 0; i < n; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Integer.compare(timestamp[a], timestamp[b]));
        Map<String, List<String>> byUser = new LinkedHashMap<>();
        for (int i : order) byUser.computeIfAbsent(username[i], z -> new ArrayList<>()).add(website[i]);
        Map<String, Integer> score = new HashMap<>();
        for (List<String> sites : byUser.values()) {
            Set<String> mine = new HashSet<>();
            int m = sites.size();
            for (int a = 0; a < m; a++)
                for (int b = a + 1; b < m; b++)
                    for (int c = b + 1; c < m; c++)
                        mine.add(sites.get(a) + " " + sites.get(b) + " " + sites.get(c));
            for (String key : mine) score.merge(key, 1, Integer::sum);
        }
        String best = "";
        int bestScore = 0;
        for (Map.Entry<String, Integer> e : score.entrySet()) {
            int s = e.getValue();
            if (s > bestScore || (s == bestScore && e.getKey().compareTo(best) < 0)) { best = e.getKey(); bestScore = s; }
        }
        return best.split(" ");
    }
}
