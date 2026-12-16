import java.util.*;
class Solution {
    public String[] solve(String[] tasks, String[][] resources, String[] available) {
        Set<String> supply = new HashSet<>(Arrays.asList(available));
        Map<String, Integer> waiting = new HashMap<>();
        Map<String, List<String>> users = new HashMap<>();
        ArrayDeque<String> queue = new ArrayDeque<>();
        for (int i = 0; i < tasks.length; i++) {
            int need = 0;
            for (String r : resources[i]) {
                if (supply.contains(r)) continue;
                need++;
                users.computeIfAbsent(r, x -> new ArrayList<>()).add(tasks[i]);
            }
            waiting.put(tasks[i], need);
            if (need == 0) queue.add(tasks[i]);
        }
        List<String> done = new ArrayList<>();
        while (!queue.isEmpty()) {
            String t = queue.poll();
            done.add(t);
            for (String u : users.getOrDefault(t, Collections.emptyList())) {
                waiting.put(u, waiting.get(u) - 1);
                if (waiting.get(u) == 0) queue.add(u);
            }
        }
        return done.toArray(new String[0]);
    }
}
