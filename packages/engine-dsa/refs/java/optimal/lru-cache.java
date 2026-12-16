import java.util.*;

class LNode {
    int key, value;
    LNode prev, next;
    LNode(int key, int value) { this.key = key; this.value = value; }
}

class Solution {
    private final LNode head = new LNode(-1, 0), tail = new LNode(-1, 0);

    private void unlink(LNode node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
    }

    private void addFront(LNode node) {
        node.next = head.next;
        node.prev = head;
        head.next.prev = node;
        head.next = node;
    }

    public Integer[] solve(int cap, Op[] ops) {
        head.next = tail;
        tail.prev = head;
        Map<Integer, LNode> map = new HashMap<>();
        Integer[] out = new Integer[ops.length];
        for (int i = 0; i < ops.length; i++) {
            Op op = ops[i];
            LNode node = map.get(op.key);
            if (op.name.equals("get")) {
                if (node == null) { out[i] = -1; continue; }
                unlink(node);
                addFront(node);
                out[i] = node.value;
            } else {
                if (node != null) {
                    node.value = op.value;
                    unlink(node);
                    addFront(node);
                } else {
                    if (map.size() == cap) {
                        LNode lru = tail.prev;
                        unlink(lru);
                        map.remove(lru.key);
                    }
                    LNode fresh = new LNode(op.key, op.value);
                    addFront(fresh);
                    map.put(op.key, fresh);
                }
                out[i] = null;
            }
        }
        return out;
    }
}
