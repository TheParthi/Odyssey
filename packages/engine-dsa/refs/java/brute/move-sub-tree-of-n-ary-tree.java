import java.util.*;

class Solution {
    public Integer[] solve(Integer[] tree, int p, int q) {
        Map<Integer, List<Integer>> kids = new LinkedHashMap<>();
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(tree[0]);
        int i = 2;
        while (!queue.isEmpty()) {
            int x = queue.poll();
            kids.put(x, new ArrayList<>());
            while (i < tree.length && tree[i] != null) {
                kids.get(x).add(tree[i]);
                queue.add(tree[i]);
                i++;
            }
            i++;
        }
        int root = tree[0];
        Integer pp = null;
        Integer qp = null;
        for (Map.Entry<Integer, List<Integer>> e : kids.entrySet()) {
            if (e.getValue().contains(p)) pp = e.getKey();
            if (e.getValue().contains(q)) qp = e.getKey();
        }
        boolean under = false;
        ArrayDeque<Integer> stack = new ArrayDeque<>();
        stack.push(p);
        while (!stack.isEmpty()) {
            int x = stack.pop();
            if (x == q) under = true;
            for (int c : kids.get(x)) stack.push(c);
        }
        boolean ppIsQ = pp != null && pp == q;
        if (!ppIsQ && under) {
            kids.get(qp).remove(Integer.valueOf(q));
            if (pp == null) root = q;
            else {
                List<Integer> l = kids.get(pp);
                l.set(l.indexOf(p), q);
            }
            kids.get(q).add(p);
        } else if (!ppIsQ) {
            kids.get(pp).remove(Integer.valueOf(p));
            kids.get(q).add(p);
        }
        List<Integer> out = new ArrayList<>();
        out.add(root);
        out.add(null);
        queue.add(root);
        while (!queue.isEmpty()) {
            int x = queue.poll();
            for (int c : kids.get(x)) {
                out.add(c);
                queue.add(c);
            }
            out.add(null);
        }
        while (out.get(out.size() - 1) == null) out.remove(out.size() - 1);
        return out.toArray(new Integer[0]);
    }
}
