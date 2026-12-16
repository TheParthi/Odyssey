import java.util.*;

class Solution {
    private int[] parent;

    private int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    public String[][] solve(String[][] accounts) {
        parent = new int[accounts.length];
        for (int i = 0; i < parent.length; i++) parent[i] = i;
        Map<String, Integer> owner = new LinkedHashMap<>();
        for (int i = 0; i < accounts.length; i++) {
            for (int j = 1; j < accounts[i].length; j++) {
                String email = accounts[i][j];
                Integer o = owner.get(email);
                if (o == null) owner.put(email, i);
                else parent[find(i)] = find(o);
            }
        }
        Map<Integer, List<String>> groups = new LinkedHashMap<>();
        for (Map.Entry<String, Integer> e : owner.entrySet()) {
            groups.computeIfAbsent(find(e.getValue()), r -> new ArrayList<>()).add(e.getKey());
        }
        List<String[]> out = new ArrayList<>();
        for (Map.Entry<Integer, List<String>> g : groups.entrySet()) {
            List<String> emails = g.getValue();
            Collections.sort(emails);
            String[] row = new String[emails.size() + 1];
            row[0] = accounts[g.getKey()][0];
            for (int i = 0; i < emails.size(); i++) row[i + 1] = emails.get(i);
            out.add(row);
        }
        out.sort((a, b) -> a[0].equals(b[0]) ? a[1].compareTo(b[1]) : a[0].compareTo(b[0]));
        return out.toArray(new String[0][]);
    }
}
