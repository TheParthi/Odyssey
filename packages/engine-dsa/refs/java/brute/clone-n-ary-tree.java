import java.util.*;

class Solution {
    public Result solve(Node root) {
        Set<Node> originals = Collections.newSetFromMap(new IdentityHashMap<>());
        List<Integer> list = new ArrayList<>();
        if (root != null) {
            list.add(root.val);
            list.add(null);
            List<Node> queue = new ArrayList<>();
            queue.add(root);
            int head = 0;
            while (head < queue.size()) {
                Node cur = queue.get(head);
                head++;
                originals.add(cur);
                for (Node kid : cur.children) {
                    list.add(kid.val);
                    queue.add(kid);
                }
                list.add(null);
            }
        }
        Node fresh = null;
        if (!list.isEmpty()) {
            fresh = new Node(list.get(0));
            List<Node> built = new ArrayList<>();
            built.add(fresh);
            int head = 0;
            int k = 2;
            while (k < list.size()) {
                Node cur = built.get(head);
                head++;
                while (k < list.size() && list.get(k) != null) {
                    Node kid = new Node(list.get(k));
                    cur.children.add(kid);
                    built.add(kid);
                    k++;
                }
                k++;
            }
        }
        List<Integer> serial = new ArrayList<>();
        boolean shared = false;
        if (fresh != null) {
            serial.add(fresh.val);
            serial.add(null);
            List<Node> again = new ArrayList<>();
            again.add(fresh);
            int head = 0;
            while (head < again.size()) {
                Node cur = again.get(head);
                head++;
                shared = shared || originals.contains(cur);
                for (Node kid : cur.children) {
                    serial.add(kid.val);
                    again.add(kid);
                }
                serial.add(null);
            }
        }
        while (!serial.isEmpty() && serial.get(serial.size() - 1) == null) serial.remove(serial.size() - 1);
        return new Result(serial.toArray(new Integer[0]), !shared);
    }
}
